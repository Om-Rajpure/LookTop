import { NextResponse } from 'next/server';
import { authorizeAdminRequest, extractClientIp } from '@/lib/admin-auth';
import { moderateProductReview } from '@/lib/catalog-store';

export async function POST(
  request: Request,
  context: { params: Promise<{ reviewId: string }> }
) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'reviews:moderate',
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const { reviewId } = await context.params;
  let body: { status?: 'APPROVED' | 'HIDDEN' };
  try {
    body = (await request.json()) as { status?: 'APPROVED' | 'HIDDEN' };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid payload.' } },
      { status: 400 }
    );
  }

  if (body.status !== 'APPROVED' && body.status !== 'HIDDEN') {
    return NextResponse.json(
      { error: { code: 'INVALID_STATUS', message: 'Status must be APPROVED or HIDDEN.' } },
      { status: 400 }
    );
  }

  const res = await moderateProductReview(reviewId, body.status, {
    staffId: auth.context.staffId,
    email: auth.context.email,
    activeRole: auth.context.activeRole,
    ipAddress: extractClientIp(request),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: { code: 'NOT_FOUND', message: res.message } },
      { status: res.status }
    );
  }

  return NextResponse.json({ review: res.review });
}
