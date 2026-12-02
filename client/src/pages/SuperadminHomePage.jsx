import { roleHomes } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import usePageTitle from '../hooks/usePageTitle.js';

// The superadmin role home. Later tasks add this role's screens and links here.
function SuperadminHomePage() {
  const { user } = useAuth();
  usePageTitle(roleHomes.superadmin.title);

  return (
    <div className='page'>
      <h1>{roleHomes.superadmin.title}</h1>
      <p className='page-lead'>Xin chào, <strong>{user.name}</strong>.</p>
      <p>Bạn đang đăng nhập với vai trò {roleHomes.superadmin.label}.</p>
    </div>
  );
}

export default SuperadminHomePage;
