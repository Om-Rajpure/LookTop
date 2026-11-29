import { model } from '@medusajs/framework/utils';

export const CodVerification = model.define('looktop_cod_verification', {
  id: model.id().primaryKey(),
  order_id: model.text(),
  channel: model.text().default('WHATSAPP_SMS'),
  challenge_hash: model.text(),
  status: model.enum(['PENDING', 'VERIFIED', 'FAILED', 'EXPIRED']).default('PENDING'),
  attempts_count: model.number().default(0),
  expires_at: model.dateTime(),
  verified_at: model.dateTime().nullable(),
});
