import { redirect } from 'next/navigation';
import { getAuthenticatedAdminSession } from '@/lib/admin-auth';
import AdminWorkspace from '@/components/admin/AdminWorkspace';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await getAuthenticatedAdminSession();
  if (!session) {
    redirect('/admin/login');
  }

  return (
    <AdminWorkspace
      initialStaff={{
        staffId: session.staffId,
        email: session.email,
        fullName: session.fullName,
        assignedRoles: session.assignedRoles,
        activeRole: session.activeRole,
        isOwnerAllowlisted: session.isOwnerAllowlisted,
        mfaEnabled: session.mfaEnabled,
        stepUpActive: session.stepUpActive,
        stepUpExpiresAt: session.stepUpExpiresAt,
        sessionExpiresAt: session.sessionExpiresAt,
      }}
    />
  );
}
