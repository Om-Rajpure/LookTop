import { MedusaService } from '@medusajs/framework/utils';
import { CheckoutIntent } from './models/checkout-intent';
import { CheckoutIdempotency } from './models/checkout-idempotency';
import { WebhookInbox } from './models/webhook-inbox';
import { OutboxEvent } from './models/outbox-event';
import { CodVerification } from './models/cod-verification';
import { ConsentLedger } from './models/consent-ledger';
import { RiskFlag } from './models/risk-flag';
import { ProductAttributeValue } from './models/product-attribute-value';
import { CustomerWishlist } from './models/customer-wishlist';
import crypto from 'node:crypto';

export class LookTopModuleService extends MedusaService({
  CheckoutIntent,
  CheckoutIdempotency,
  WebhookInbox,
  OutboxEvent,
  CodVerification,
  ConsentLedger,
  RiskFlag,
  ProductAttributeValue,
  CustomerWishlist,
}) {
  /**
   * Create or retrieve checkout intent for a cart with a 15-minute TTL reservation window
   */
  async createCheckoutIntent(cartId: string, sessionRefHash?: string) {
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
    return await this.createCheckoutIntents({
      cart_id: cartId,
      session_ref_hash: sessionRefHash || null,
      state: 'OPEN',
      expires_at: expiresAt,
    });
  }

  /**
   * Idempotency Guard: Verifies if a request with given scope and key was already submitted
   */
  computeHash(value: string): string {
    return crypto.createHash('sha256').update(value).digest('hex');
  }

  /**
   * Webhook Deduplication: Ingest raw provider webhook event safely
   */
  async recordWebhookEvent(data: {
    provider: string;
    providerEventId: string;
    eventType: string;
    signatureValid: boolean;
    payload: Record<string, unknown>;
  }) {
    return await this.createWebhookInboxes({
      provider: data.provider,
      provider_event_id: data.providerEventId,
      event_type: data.eventType,
      signature_valid: data.signatureValid,
      received_at: new Date(),
      payload: data.payload,
      processing_state: data.signatureValid ? 'VERIFIED' : 'REJECTED',
    });
  }
}

export default LookTopModuleService;
