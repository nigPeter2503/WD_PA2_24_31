import { roleHomes } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import usePageTitle from '../hooks/usePageTitle.js';

// The admin role home. Later tasks add this role's screens and links here.
function AdminHomePage() {
  const { user } = useAuth();
  usePageTitle(roleHomes.admin.title);

  return (
    <div className='page'>
      <h1>{roleHomes.admin.title}</h1>
      <p className='page-lead'>Xin chào, <strong>{user.name}</strong>.</p>
      <p>Bạn đang đăng nhập với vai trò {roleHomes.admin.label}.</p>
    </div>
  );
}

export default AdminHomePage;
