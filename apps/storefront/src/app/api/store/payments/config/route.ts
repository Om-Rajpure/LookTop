import { NextResponse } from 'next/server';
import { getCodPolicyConfig, getPublicBeneficiarySummary } from '@/lib/payment-engine';

export async function GET() {
  const [beneficiary, codPolicy] = await Promise.all([
    Promise.resolve(getPublicBeneficiarySummary()),
    getCodPolicyConfig(),
  ]);

  return NextResponse.json({
    beneficiary,
    codPolicy,
  });
}
