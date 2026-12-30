import { Link, useLocation } from 'react-router-dom';
import { roleHomes } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import usePageTitle from '../hooks/usePageTitle.js';

function NotFoundPage() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  usePageTitle('Không tìm thấy trang');

  return (
    <div className='page'>
      <h1>Không tìm thấy trang</h1>
      <p>
        Đường dẫn <code className='path-text'>{pathname}</code> không có trong GradStudio.
      </p>
      <p className='page-actions'>
        <Link className='button button-primary' to='/'>
          Về trang chủ
        </Link>
        {user && (
          <Link className='button button-secondary' to={roleHomes[user.role].path}>
            Về trang {roleHomes[user.role].title}
          </Link>
        )}
      </p>
    </div>
  );
}

export default NotFoundPage;
