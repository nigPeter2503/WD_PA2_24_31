import { roleHomes } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import usePageTitle from '../hooks/usePageTitle.js';

// The staff role home. Later tasks add this role's screens and links here.
function StaffHomePage() {
  const { user } = useAuth();
  usePageTitle(roleHomes.staff.title);

  return (
    <div className='page'>
      <h1>{roleHomes.staff.title}</h1>
      <p className='page-lead'>Xin chào, <strong>{user.name}</strong>.</p>
      <p>Bạn đang đăng nhập với vai trò {roleHomes.staff.label}.</p>
    </div>
  );
}

export default StaffHomePage;
