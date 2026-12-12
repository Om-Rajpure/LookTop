import { NextResponse } from 'next/server';
import { getStoreCmsConfigSync } from '@/lib/cms-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ cms: getStoreCmsConfigSync() });
}
