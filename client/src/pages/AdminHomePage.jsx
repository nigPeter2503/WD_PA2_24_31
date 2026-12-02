import { Link } from 'react-router-dom';
import { roleHomes } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import usePageTitle from '../hooks/usePageTitle.js';

// The admin role home: links to the admin's screens. Later stages add more links here.
function AdminHomePage() {
  const { user } = useAuth();
  usePageTitle(roleHomes.admin.title);

  return (
    <div className='page'>
      <h1>{roleHomes.admin.title}</h1>
      <p className='page-lead'>Xin chào, <strong>{user.name}</strong>.</p>
      <p>Bạn đang đăng nhập với vai trò {roleHomes.admin.label}.</p>
      <nav aria-label='Trang của Admin'>
        <ul className='home-links'>
          <li className='home-link-item'>
            <Link className='button button-primary' to='/admin/conversations'>Cuộc trò chuyện với khách hàng</Link>
            <p>Trả lời khách, xem lịch nhân viên và phòng, kiểm tra trùng lịch, đề xuất giờ và tạo booking.</p>
          </li>
        </ul>
      </nav>
    </div>
  );
}

export default AdminHomePage;
