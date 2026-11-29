import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';

export const GET = (req: MedusaRequest, res: MedusaResponse) => {
  res.status(200).json({
    status: 'ok',
    service: 'looktop-commerce',
    version: '1.0.0',
    market: 'IN',
    currency: 'INR',
    timestamp: new Date().toISOString(),
  });
};
