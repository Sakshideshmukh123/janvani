import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import { LoadingBlock } from '../ui/States.jsx';

/** Route guard: requires a logged-in user with the given role. */
export function RequireRole({ role }) {
  const { user, initializing } = useAuth();
  const location = useLocation();
  if (initializing) return <LoadingBlock className="py-32" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/citizen'} replace />;
  return <Outlet />;
}

/** Sends logged-in users away from login/register pages. */
export function GuestOnly() {
  const { user, initializing } = useAuth();
  if (initializing) return <LoadingBlock className="py-32" />;
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/citizen'} replace />;
  return <Outlet />;
}
