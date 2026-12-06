import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageSpinner } from './feedback';

// Pages that need a signed-in user.
export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <PageSpinner label="Signing you in" />;
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

// Sign-in and register pages are skipped when already signed in.
export function GuestRoute() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <PageSpinner label="Signing you in" />;
  // After signing in, go back to the page that sent the user here.
  if (status === 'authed') return <Navigate to={location.state?.from?.pathname || '/projects'} replace />;
  return <Outlet />;
}
