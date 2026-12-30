import { Link } from 'react-router-dom';
import { roleHomes } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import usePageTitle from '../hooks/usePageTitle.js';

function NoAccessPage() {
  const { user } = useAuth();
  const home = roleHomes[user.role];
  usePageTitle('Không có quyền truy cập');

  return (
    <div className='page'>
      <h1>Không có quyền truy cập</h1>
      <p>
        Tài khoản {user.name} ({home.label}) không có quyền xem trang này.
      </p>
      <p className='page-actions'>
        <Link className='button button-primary' to={home.path}>
          Về trang {home.title}
        </Link>
      </p>
    </div>
  );
}

export default NoAccessPage;
