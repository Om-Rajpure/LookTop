import { redirect } from 'next/navigation';
import { getAuthenticatedAdminSession } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export default async function LegacyDashboardRedirectPage() {
  const session = await getAuthenticatedAdminSession();
  if (!session) {
    redirect('/admin/login');
  }

  redirect('/admin');
}
