import crypto from 'node:crypto';
import type { MedusaRequest } from '@medusajs/framework/http';

/**
 * Verifies either Medusa native auth_context OR a shared internal BFF secret
 * sent from the authenticated Next.js storefront BFF.
 * Never trusts spoofable x-staff-email / x-looktop-customer-id headers alone.
 */
export function hasVerifiedInternalBffAccess(req: MedusaRequest): boolean {
  const actorId = (req as { auth_context?: { actor_id?: string } }).auth_context?.actor_id;
  if (actorId && typeof actorId === 'string' && actorId.length > 0) {
    return true;
  }

  const configured = process.env.LOOKTOP_INTERNAL_API_SECRET?.trim();
  const providedHeader = req.headers['x-looktop-internal-secret'];
  const provided = typeof providedHeader === 'string' ? providedHeader.trim() : '';

  if (!configured || configured.length < 16 || !provided) {
    return false;
  }

  const a = Buffer.from(configured, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
