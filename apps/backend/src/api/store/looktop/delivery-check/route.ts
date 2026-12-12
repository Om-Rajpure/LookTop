import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const { postal_code } = req.body as { postal_code?: string };

  if (!postal_code || !/^[1-9][0-9]{5}$/.test(postal_code.trim())) {
    return res.status(400).json({
      error: {
        code: 'INVALID_POSTAL_CODE',
        message: 'Please provide a valid 6-digit Indian postal PIN code.',
      },
    });
  }

  const pin = postal_code.trim();

  // Army/Field Post Office (APO/FPO) PIN prefixes (90-99) are not serviceable by commercial 3PL couriers
  const isApoFpo = /^9[0-9]/.test(pin);
  if (isApoFpo) {
    return res.status(200).json({
      postal_code: pin,
      serviceable: false,
      cod_available: false,
      standard_delivery_days: null,
      express_delivery_days: null,
      cutoff_time: '14:00 IST',
      message: 'Delivery is currently unavailable for APO/FPO or restricted postal codes.',
    });
  }

  // Basic Tier classification heuristic for demonstration & testing
  // In Phase 6, this calls Shiprocket API adapter
  const isMetro = ['11', '40', '56', '60', '70', '50'].some((prefix) => pin.startsWith(prefix));
  const estimatedDays = isMetro ? 3 : 5;

  return res.status(200).json({
    postal_code: pin,
    serviceable: true,
    cod_available: true,
    standard_delivery_days: estimatedDays,
    express_delivery_days: isMetro ? 2 : null,
    cutoff_time: '14:00 IST',
    message: `Delivery available in ${estimatedDays} business days. Cash on delivery available.`,
  });
};
