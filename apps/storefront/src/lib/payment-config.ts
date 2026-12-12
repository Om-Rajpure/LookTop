import { POLICIES } from '@looktop/config';

export interface CentralizedPaymentConfig {
  providerMode: 'personal_direct' | 'merchant_gateway';
  paymentModeLabel: string;
  currency: string;
  upiVpa: string | null;
  upiPayeeName: string | null;
  paymentContactNumber: string | null;
  staticQrUrl: string | null;
  bankAccountHolder: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankIfsc: string | null;
}

export interface PublicBeneficiarySummary {
  providerMode: 'personal_direct' | 'merchant_gateway';
  paymentModeLabel: string;
  currency: string;
  upiConfigured: boolean;
  upiVpa: string | null;
  upiPayeeName: string | null;
  paymentContactNumber: string | null;
  staticQrUrl: string | null;
  bankTransferConfigured: boolean;
  bankDetails: {
    accountHolder: string;
    bankName: string;
    accountNumber: string;
    ifsc: string;
  } | null;
}

const VALID_VPA_REGEX = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/;

/**
 * Single centralized payment configuration source for LookTop server & checkout APIs.
 * All beneficiary identifiers come from environment configuration.
 */
export function getCentralizedPaymentConfig(): CentralizedPaymentConfig {
  const modeEnv = process.env.LOOKTOP_PAYMENT_MODE?.trim() ?? 'UPI';
  const providerMode =
    modeEnv.toLowerCase() === 'merchant_gateway' ? 'merchant_gateway' : 'personal_direct';
  const rawVpa = process.env.LOOKTOP_UPI_VPA?.trim() || null;
  const upiVpa = rawVpa && VALID_VPA_REGEX.test(rawVpa) ? rawVpa : null;
  const upiPayeeName = process.env.LOOKTOP_UPI_PAYEE_NAME?.trim() || null;
  const paymentContactNumber =
    process.env.LOOKTOP_UPI_CONTACT_NUMBER?.replace(/[^0-9]/g, '').slice(0, 15) || null;
  const staticQrUrl = process.env.LOOKTOP_STATIC_QR_URL?.trim() || null;
  const currency = process.env.LOOKTOP_CURRENCY?.trim()?.toUpperCase() || POLICIES.currency;

  const bankAccountHolder = process.env.LOOKTOP_BANK_ACCOUNT_HOLDER?.trim() || null;
  const bankName = process.env.LOOKTOP_BANK_NAME?.trim() || null;
  const bankAccountNumber = process.env.LOOKTOP_BANK_ACCOUNT_NUMBER?.trim() || null;
  const bankIfsc = process.env.LOOKTOP_BANK_IFSC?.trim()?.toUpperCase() || null;

  return {
    providerMode,
    paymentModeLabel: modeEnv === 'merchant_gateway' ? 'MERCHANT_UPI' : 'UPI',
    currency,
    upiVpa,
    upiPayeeName,
    paymentContactNumber,
    staticQrUrl,
    bankAccountHolder,
    bankName,
    bankAccountNumber,
    bankIfsc,
  };
}

export function getPublicBeneficiarySummaryFromConfig(): PublicBeneficiarySummary {
  const cfg = getCentralizedPaymentConfig();
  return {
    providerMode: cfg.providerMode,
    paymentModeLabel: cfg.paymentModeLabel,
    currency: cfg.currency,
    upiConfigured: Boolean(cfg.upiVpa && cfg.upiPayeeName),
    upiVpa: cfg.upiVpa,
    upiPayeeName: cfg.upiPayeeName,
    paymentContactNumber: cfg.paymentContactNumber,
    staticQrUrl: cfg.staticQrUrl,
    bankTransferConfigured: Boolean(
      cfg.bankAccountHolder && cfg.bankName && cfg.bankAccountNumber && cfg.bankIfsc
    ),
    bankDetails:
      cfg.bankAccountHolder && cfg.bankName && cfg.bankAccountNumber && cfg.bankIfsc
        ? {
            accountHolder: cfg.bankAccountHolder,
            bankName: cfg.bankName,
            accountNumber: cfg.bankAccountNumber,
            ifsc: cfg.bankIfsc,
          }
        : null,
  };
}
