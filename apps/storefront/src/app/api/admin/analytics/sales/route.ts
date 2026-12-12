import { NextResponse } from 'next/server';
import { authorizeAdminRequest } from '@/lib/admin-auth';
import {
  getSalesAnalyticsReport,
  type DatePreset,
} from '@/lib/analytics-store';

export async function GET(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'analytics:sales',
    requireCsrf: false,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const { searchParams } = new URL(request.url);
  const preset = (searchParams.get('preset') as DatePreset) || '30d';
  const from = searchParams.get('from') || undefined;
  const to = searchParams.get('to') || undefined;

  const report = await getSalesAnalyticsReport({ preset, from, to });
  return NextResponse.json(report);
}
