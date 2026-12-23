import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getReturnPath } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import NoAccessPage from '../pages/NoAccessPage.jsx';

// Guards every route of one role. Signed out: go to sign-in and keep the asked-for
// route in the router's location state. Another role: stay on the path, show no access.
function RequireRole({ role }) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();

  if (!user) {
    return <Navigate to='/sign-in' replace state={{ from: getReturnPath(`${pathname}${search}`) }} />;
  }
  if (user.role !== role) {
    return <NoAccessPage />;
  }
  return <Outlet />;
}

export default RequireRole;
