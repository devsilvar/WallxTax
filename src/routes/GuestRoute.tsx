import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getSafeNextPath } from '../pages/Login';
import { useAuthStore } from '@/stores/auth.store.ts';
import PageLoader from '@/components/ui/PageLoader.tsx';

export default function GuestRoute() {
  const location = useLocation();
  const isBootstrapping = useAuthStore((s) => s.isBootstrapping);
  const hasCheckedAuth = useAuthStore((s) => s.hasCheckedAuth);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'admin') {
      useAuthStore.getState().logout();
      const adminUrl = import.meta.env.VITE_ADMIN_URL || 'https://admin.paymytax.ng';
      window.location.replace(`${adminUrl}/admin/login`);
    }
  }, [isAuthenticated, user]);

  if (isBootstrapping || !hasCheckedAuth) {
    return <PageLoader minHeight="min-h-screen" message="Loading WallXERP..." />;
  }

  if (isAuthenticated && user) {
    if (user.role === 'admin') {
      return null;
    }
    const nextParam = new URLSearchParams(location.search).get('next');
    return <Navigate to={getSafeNextPath(nextParam, user.role)} replace />;
  }

  return <Outlet />;
}
