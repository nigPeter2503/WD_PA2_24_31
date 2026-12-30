import { Link } from 'react-router-dom';
import { roleHomes } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import usePageTitle from '../hooks/usePageTitle.js';

function SuperadminHomePage() {
  const { user } = useAuth();
  usePageTitle(roleHomes.superadmin.title);

  return (
    <div className='page'>
      <h1>{roleHomes.superadmin.title}</h1>
      <p className='page-lead'>
        Xin chào, <strong>{user.name}</strong>.
      </p>
      <p>Bạn đang đăng nhập với vai trò {roleHomes.superadmin.label}.</p>
      <nav aria-label='Trang Quản trị hệ thống'>
        <ul className='home-links'>
          <li className='home-link-item'>
            <Link className='button button-primary' to='/superadmin/admins'>
              Tài khoản Admin
            </Link>
            <p>Xem danh sách và tạo tài khoản Admin.</p>
          </li>
          <li className='home-link-item'>
            <Link className='button button-secondary' to='/superadmin/settings'>
              Cài đặt hệ thống
            </Link>
            <p>Đổi giờ mở cửa, đóng cửa và thời gian gửi nhắc lịch.</p>
          </li>
        </ul>
      </nav>
    </div>
  );
}

export default SuperadminHomePage;
