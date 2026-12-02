import { roleHomes } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';

// The customer role home. Later tasks add this role's screens and links here.
function CustomerHomePage() {
  const { user } = useAuth();

  return (
    <div className='page'>
      <h1>{roleHomes.customer.title}</h1>
      <p className='page-lead'>Xin chào, <strong>{user.name}</strong>.</p>
      <p>Bạn đang đăng nhập với vai trò {roleHomes.customer.label}.</p>
    </div>
  );
}

export default CustomerHomePage;
