import { NextResponse } from 'next/server';
import { getAllCatalogProductsSync } from '@/lib/catalog-store';
import { getPublicBeneficiarySummaryFromConfig } from '@/lib/payment-config';

export const dynamic = 'force-dynamic';

export async function GET() {
  const isProd = process.env.NODE_ENV === 'production';
  const catalogCount = getAllCatalogProductsSync({ includeUnpublished: false }).length;
  const paymentSummary = getPublicBeneficiarySummaryFromConfig();

  const hasCustomerSecret = Boolean(
    process.env.CUSTOMER_SESSION_SECRET?.trim() || process.env.JWT_SECRET?.trim()
  );
  const hasAdminSecret = Boolean(
    process.env.LOOKTOP_ADMIN_SESSION_SECRET?.trim() || process.env.JWT_SECRET?.trim()
  );
  const hasAdminHash = Boolean(process.env.LOOKTOP_ADMIN_PASSWORD_HASH?.trim());
  const hasOtpProvider = Boolean(process.env.LOOKTOP_OTP_PROVIDER?.trim());
  const hasDurableDir = Boolean(process.env.LOOKTOP_DATA_DIR?.trim());

  const checks = {
    catalogLoaded: catalogCount > 0,
    upiConfigured: paymentSummary.upiConfigured,
    secretsConfigured: !isProd || (hasCustomerSecret && hasAdminSecret && hasAdminHash),
    otpProviderConfigured: hasOtpProvider,
    durableDataDirConfigured: hasDurableDir,
    postgresConfigured: Boolean(process.env.DATABASE_URL?.trim()),
  };

  const healthy = checks.catalogLoaded && checks.secretsConfigured;

  return NextResponse.json(
    {
      status: healthy ? 'ok' : 'degraded',
      service: '@looktop/storefront',
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
      checks,
    },
    {
      status: healthy ? 200 : 503,
      headers: { 'Cache-Control': 'no-store' },
    }
  );
}
